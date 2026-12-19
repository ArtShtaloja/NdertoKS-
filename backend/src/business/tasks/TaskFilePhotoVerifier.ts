import type { FileStorage } from "../shared/FileStorage.js";
import type { TaskPhotoVerifier } from "./TaskService.js";

/** Enforces that completion evidence is an uploaded project photo. */
export class TaskFilePhotoVerifier implements TaskPhotoVerifier {
  public readonly photoProofRequired = true;

  public constructor(private readonly files: FileStorage) {}

  public async assertPhotosBelongToProject(projectId: number, photoIds: readonly number[]): Promise<void> {
    for (const photoId of photoIds) await this.files.assertBelongsToProject(photoId, projectId, "PHOTO");
  }
}
